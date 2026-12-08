import {
  ALL_NUTRIENTS,
  type NutrientKey,
  type Nutrients,
  roundNutrient,
  withValue,
} from './nutrients';

/** Une ligne de repas issue d'un aliment : quantité, valeurs finales et nutriments corrigés à la main. */
export interface PortionLine {
  quantityG: number;
  values: Nutrients;
  overridden: NutrientKey[];
}

function assertAmount(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`${label} invalide : ${value}`);
}

/**
 * Valeurs pour `quantityG` grammes d'un aliment décrit pour 100 g.
 * @throws RangeError si la quantité n'est pas un nombre fini ≥ 0.
 */
export function computePortion(per100g: Nutrients, quantityG: number): Nutrients {
  assertAmount(quantityG, 'Quantité');
  const result: Partial<Record<NutrientKey, number | null>> = {};
  for (const key of ALL_NUTRIENTS) {
    const value = per100g[key];
    if (value === undefined) continue;
    result[key] = value === null ? null : roundNutrient(key, (value * quantityG) / 100);
  }
  return result as Nutrients;
}

export function createPortionLine(per100g: Nutrients, quantityG: number): PortionLine {
  return { quantityG, values: computePortion(per100g, quantityG), overridden: [] };
}

export function overrideValue(line: PortionLine, key: NutrientKey, value: number): PortionLine {
  assertAmount(value, 'Valeur');
  return {
    quantityG: line.quantityG,
    values: withValue(line.values, key, roundNutrient(key, value)),
    overridden: line.overridden.includes(key) ? [...line.overridden] : [...line.overridden, key],
  };
}

export function changeQuantity(
  line: PortionLine,
  per100g: Nutrients,
  quantityG: number,
): PortionLine {
  let values = computePortion(per100g, quantityG);
  const overridden: NutrientKey[] = [];
  for (const key of line.overridden) {
    const kept = line.values[key];
    if (typeof kept === 'number') {
      values = withValue(values, key, kept);
      overridden.push(key);
    }
  }
  return { quantityG, values, overridden };
}

export function resetValue(line: PortionLine, per100g: Nutrients, key: NutrientKey): PortionLine {
  const computed = computePortion(per100g, line.quantityG);
  return {
    quantityG: line.quantityG,
    values: withValue(line.values, key, computed[key] ?? null),
    overridden: line.overridden.filter((k) => k !== key),
  };
}
