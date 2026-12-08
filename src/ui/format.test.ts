import { describe, expect, it } from 'vitest';
import { formatNumber, formatNutrient } from './format';

describe('formatNumber', () => {
  it('utilise la virgule décimale et un séparateur de milliers fr-FR', () => {
    expect(formatNumber(8.1, 1)).toBe('8,1');
    expect(formatNumber(1650)).toMatch(/^1[\s\u2022f]650$/);
    expect(formatNumber(8.16)).toBe('8');
  });
});

describe('formatNutrient', () => {
  it('formate selon le nutriment et affiche un tiret si inconnu', () => {
    expect(formatNutrient('kcal', 220.4)).toBe('220');
    expect(formatNutrient('protein', 35.4)).toBe('35,4');
    expect(formatNutrient('sugars', null)).toBe('–');
    expect(formatNutrient('salt', undefined)).toBe('–');
  });
});
