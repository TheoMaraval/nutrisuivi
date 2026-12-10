import { useId } from 'react';
import { MACRO_NUTRIENTS, NUTRIENT_LABELS } from '../../domain/nutrients';
import type { EnergySplit } from '../../domain/stats';
import { nutrientColor } from '../../ui/nutrientColors';

interface EnergySplitCardProps {
  real: EnergySplit | null;
  target: EnergySplit | null;
}

/** Part de l'énergie apportée par P, L et G (4 / 9 / 4 kcal par gramme), réelle et cible. */
export function EnergySplitCard({ real, target }: EnergySplitCardProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="rounded-card bg-card p-4 shadow-card">
      <h2 id={titleId} className="font-head text-lg font-bold">
        Répartition de l’énergie
      </h2>
      <p className="mt-0.5 text-xs font-semibold text-mut">
        Part des kcal apportée par chaque macro (4, 9 et 4 kcal par gramme).
      </p>
      {real || target ? (
        <div className="mt-3 flex flex-col gap-3">
          {real ? (
            <SplitRow label="Réel" split={real} />
          ) : (
            // Une cible sans réel : des jours sont saisis, mais seulement en kcal (saisie rapide).
            <p className="text-sm text-mut">
              Les jours saisis n’ont que des kcal : aucune macro à répartir pour l’instant.
            </p>
          )}
          {target && <SplitRow label="Cible" split={target} />}
        </div>
      ) : (
        <p className="mt-2 text-sm text-mut">
          La répartition apparaît dès le premier jour terminé saisi.
        </p>
      )}
    </section>
  );
}

function SplitRow({ label, split }: { label: string; split: EnergySplit }) {
  return (
    <div>
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {MACRO_NUTRIENTS.map((key) => {
          const { from, to } = nutrientColor(key);
          return (
            <div
              key={key}
              data-segment={key}
              style={{
                width: `${split[key]}%`,
                background: `linear-gradient(90deg, ${from}, ${to})`,
              }}
            />
          );
        })}
      </div>
      <p className="sr-only">
        {`${label} : ${MACRO_NUTRIENTS.map((key) => `${NUTRIENT_LABELS[key]} ${split[key]} %`).join(', ')}`}
      </p>
      <p aria-hidden className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm">
        <span className="font-semibold">{`${label} :`}</span>
        {MACRO_NUTRIENTS.map((key) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: nutrientColor(key).to }}
            />
            {`${NUTRIENT_LABELS[key]} ${split[key]} %`}
          </span>
        ))}
      </p>
    </div>
  );
}
