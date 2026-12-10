import { useId } from 'react';
import {
  MACRO_NUTRIENTS,
  NUTRIENT_LABELS,
  type ExtraNutrient,
  type NutrientKey,
  type Nutrients,
} from '../../domain/nutrients';
import { formatNutrient } from '../../ui/format';
import { nutrientColor } from '../../ui/nutrientColors';
import { NBSP } from '../../ui/typography';

/** Repère d'objectif aux 4/5 de la barre : un dépassement reste visible jusqu'à 125 %. */
const GOAL_AT = 0.8;

interface MacroAveragesProps {
  averages: Nutrients | null;
  /** Moyenne des objectifs des mêmes jours ; un supplément sans objectif vaut `null`. */
  goal: Nutrients | null;
  /** Suppléments activés dans le profil. */
  extras: readonly ExtraNutrient[];
}

/** Moyennes des macros (et des suppléments activés) face à l'objectif : barre et repère. */
export function MacroAverages({ averages, goal, extras }: MacroAveragesProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="rounded-card bg-card p-4 shadow-card">
      <h2 id={titleId} className="font-head text-lg font-bold">
        Moyennes vs objectif
      </h2>
      {averages && [...MACRO_NUTRIENTS, ...extras].some((key) => (goal?.[key] ?? 0) > 0) && (
        <p aria-hidden className="mt-0.5 text-xs font-semibold text-mut">
          Trait vertical : ton objectif
        </p>
      )}
      {averages ? (
        <ul role="list" className="flex flex-col">
          {[...MACRO_NUTRIENTS, ...extras].map((key) => (
            <MacroRow
              key={key}
              nutrient={key}
              value={averages[key] ?? null}
              goal={goal?.[key] ?? null}
            />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-mut">
          Les moyennes apparaissent dès le premier jour terminé saisi.
        </p>
      )}
    </section>
  );
}

interface MacroRowProps {
  nutrient: NutrientKey;
  value: number | null;
  goal: number | null;
}

function MacroRow({ nutrient, value, goal }: MacroRowProps) {
  const target = goal !== null && goal > 0 ? goal : null;
  const { from, to } = nutrientColor(nutrient);
  const label = NUTRIENT_LABELS[nutrient];
  const spokenGoal =
    target === null ? 'sans objectif' : `objectif ${formatNutrient(nutrient, target)} g`;
  const spokenValue =
    value === null ? 'pas de moyenne' : `${formatNutrient(nutrient, value)} g en moyenne`;
  const after =
    target !== null
      ? ` / ${formatNutrient(nutrient, target)}${NBSP}g`
      : value === null
        ? ' · sans objectif'
        : `${NBSP}g · sans objectif`;
  const width = target !== null && value !== null ? Math.min((value / target) * GOAL_AT, 1) : 0;
  return (
    <li className="mt-3">
      <p className="sr-only">{`${label} : ${spokenValue}, ${spokenGoal}`}</p>
      <div aria-hidden className="flex justify-between gap-2 text-sm font-semibold">
        <span>{label}</span>
        <span>
          <span className="font-head font-bold tabular-nums">
            {formatNutrient(nutrient, value)}
          </span>
          <span className="text-mut">{after}</span>
        </span>
      </div>
      {target !== null && (
        <div aria-hidden className="relative mt-1.5 h-2.5 rounded-full bg-track">
          <div
            data-fill
            className="h-full rounded-full"
            style={{
              width: `${width * 100}%`,
              background: `linear-gradient(90deg, ${from}, ${to})`,
            }}
          />
          <div
            className="absolute -top-1 h-4.5 w-[3px] rounded-sm bg-ink shadow-[0_0_0_1px_var(--card)]"
            style={{ left: `${GOAL_AT * 100}%` }}
          />
        </div>
      )}
    </li>
  );
}
