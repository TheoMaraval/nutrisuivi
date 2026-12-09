import { isExtraNutrient, type NutrientKey } from '../domain/nutrients';

export interface NutrientColor {
  from: string;
  to: string;
}

function ringVar(name: string): NutrientColor {
  return { from: `var(--ring-${name}-from)`, to: `var(--ring-${name}-to)` };
}

/**
 * Dégradé d'un nutriment, du clair au foncé : variables CSS de tokens.css (néon en mode sombre).
 * Les nutriments supplémentaires partagent une teinte neutre.
 */
export function nutrientColor(key: NutrientKey): NutrientColor {
  return ringVar(isExtraNutrient(key) ? 'extra' : key);
}
