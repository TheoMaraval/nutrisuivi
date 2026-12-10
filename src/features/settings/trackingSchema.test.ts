import { describe, expect, it } from 'vitest';
import { trackingSchema } from './trackingSchema';

describe('trackingSchema', () => {
  it('convertit les tolérances et garde les nutriments cochés', () => {
    expect(
      trackingSchema.parse({ kcalPct: ' 12 ', macroPct: '20', extraNutrients: ['fiber', 'salt'] }),
    ).toEqual({ tolerances: { kcalPct: 12, macroPct: 20 }, extraNutrients: ['fiber', 'salt'] });
  });
  it('renvoie les suppléments dans l’ordre de EXTRA_NUTRIENTS', () => {
    expect(
      trackingSchema.parse({
        kcalPct: '10',
        macroPct: '15',
        extraNutrients: ['sat_fat', 'salt', 'fiber'],
      }).extraNutrients,
    ).toEqual(['fiber', 'salt', 'sat_fat']);
  });
  it('accepte « aucun nutriment » sous la forme false (aucune case cochée)', () => {
    expect(
      trackingSchema.parse({ kcalPct: '10', macroPct: '15', extraNutrients: false }).extraNutrients,
    ).toEqual([]);
  });
  it.each([
    ['', 'Saisis une tolérance.'],
    ['abc', 'Nombre entier attendu.'],
    ['12,5', 'Nombre entier attendu.'],
    ['0', '1\u202f% minimum.'],
    ['51', '50\u202f% maximum.'],
  ])('refuse « %s »', (kcalPct, message) => {
    const result = trackingSchema.safeParse({ kcalPct, macroPct: '15', extraNutrients: [] });
    expect(result.error?.issues[0]).toMatchObject({ path: ['kcalPct'], message });
  });
  it('refuse un nutriment inconnu', () => {
    expect(
      trackingSchema.safeParse({ kcalPct: '10', macroPct: '15', extraNutrients: ['iron'] }).success,
    ).toBe(false);
  });
});
