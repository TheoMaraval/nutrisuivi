import type { ExtraNutrient, NutrientKey, Nutrients } from '../../domain/nutrients';
import { NutrientTile } from '../../ui/NutrientTile';

interface NutrientTilesProps {
  totals: Nutrients;
  goal: Nutrients | null;
  /** Nutriments supplémentaires activés dans le profil. */
  extras: readonly ExtraNutrient[];
}

export function NutrientTiles({ totals, goal, extras }: NutrientTilesProps) {
  const keys: NutrientKey[] = ['protein', 'fat', 'carbs', ...extras];
  return (
    <section aria-label="Nutriments" className="grid grid-cols-3 gap-2.5">
      {keys.map((key) => (
        <NutrientTile
          key={key}
          nutrient={key}
          value={totals[key] ?? null}
          goal={goal?.[key] ?? null}
        />
      ))}
    </section>
  );
}
