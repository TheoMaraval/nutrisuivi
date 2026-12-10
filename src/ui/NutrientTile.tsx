import { NUTRIENT_LABELS, roundNutrient, type NutrientKey } from '../domain/nutrients';
import { formatNutrient } from './format';
import { nutrientColor } from './nutrientColors';
import { ringProgress } from './Rings';
import { NBSP } from './typography';

interface NutrientTileProps {
  nutrient: NutrientKey;
  /** `null` : valeur inconnue (supplément non renseigné), affichée « – ». */
  value: number | null;
  /** `null` : pas d'objectif pour ce nutriment (supplément sans objectif). */
  goal: number | null;
}

/** Tuile « valeur / objectif » avec barre plafonnée à 100 % et dépassement annoncé en texte. */
export function NutrientTile({ nutrient, value, goal }: NutrientTileProps) {
  const { from, to } = nutrientColor(nutrient);
  const unit = nutrient === 'kcal' ? 'kcal' : 'g';
  const progress = goal !== null && value !== null ? ringProgress(value, goal) : 0;
  // Dépassement à la précision affichée : jamais « +0 g au-delà ».
  const excess =
    goal !== null && value !== null && value > goal ? roundNutrient(nutrient, value - goal) : 0;

  return (
    <div className="rounded-tile bg-card p-3 shadow-card">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-mut">
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full"
          style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
        />
        {NUTRIENT_LABELS[nutrient]}
      </p>
      <p className="mt-1.5 font-head text-xl font-bold tabular-nums">
        {formatNutrient(nutrient, value)}
        <span className="block whitespace-nowrap font-body text-xs font-semibold text-mut">
          {goal !== null ? `/ ${formatNutrient(nutrient, goal)}${NBSP}${unit}` : unit}
        </span>
      </p>
      {goal !== null && (
        <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-track">
          <div
            data-progress
            className="h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
            style={{
              width: `${progress * 100}%`,
              background: `linear-gradient(90deg, ${from}, ${to})`,
            }}
          />
        </div>
      )}
      {excess > 0 && (
        <p className="mt-1.5 text-xs font-bold text-status-bad-ink">
          +{formatNutrient(nutrient, excess)}
          {NBSP}
          {unit} au-delà
        </p>
      )}
    </div>
  );
}
