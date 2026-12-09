import { describe, expect, it } from 'vitest';
import { nutrientColor } from './nutrientColors';

describe('nutrientColor', () => {
  it('renvoie les variables propres à un nutriment de base', () => {
    expect(nutrientColor('kcal')).toEqual({
      from: 'var(--ring-kcal-from)',
      to: 'var(--ring-kcal-to)',
    });
  });
  it.each(['fiber', 'sat_fat'] as const)(
    'donne au supplément %s la teinte neutre commune',
    (key) => {
      expect(nutrientColor(key)).toEqual({
        from: 'var(--ring-extra-from)',
        to: 'var(--ring-extra-to)',
      });
    },
  );
});
