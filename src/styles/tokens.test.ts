import { describe, expect, it } from 'vitest';
import css from './tokens.css?raw';

/** Luminance relative WCAG d'une couleur `#rrggbb`. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Valeurs du thème clair : le premier bloc `:root`, avant la requête média du mode sombre. */
const LIGHT = css.split('@media')[0];

function token(name: string): string {
  const match = LIGHT.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`));
  if (!match) throw new Error(`Jeton introuvable : --${name}`);
  return match[1];
}

describe('tokens (clair)', () => {
  // Les anneaux sont dessinés sur la carte, les barres sur la piste (`bg-track`).
  it.each(['kcal', 'protein', 'fat', 'carbs', 'extra'])(
    'la fin du dégradé %s fait au moins 3:1 sur la carte et sur la piste (WCAG 1.4.11)',
    (nutrient) => {
      const end = token(`ring-${nutrient}-to`);
      expect(contrast(end, token('card'))).toBeGreaterThanOrEqual(3);
      expect(contrast(end, token('track'))).toBeGreaterThanOrEqual(3);
    },
  );
});
